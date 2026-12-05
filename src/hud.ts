import { required } from "./assert.ts";
import { paintPortrait, tally } from "./creatures.ts";
import { level } from "./level.ts";

// The status in the top-left corner of the scene: the moths caught in this stage (and the chapter),
// and which stage this is. A catch makes it bump instead of bringing up the stage card.
const hud = document.getElementById("hud");
const moths = hud?.querySelector<HTMLElement>(".moths");
const stageLine = hud?.querySelector<HTMLElement>(".stage");
const icon = hud?.querySelector("canvas")?.getContext("2d");
if (icon) {paintPortrait(icon, "duskMoth");}

let shown = "";
let lastCaught = -1;

/** Shows the status for the stage the traveler is in; cheap when nothing changed, so it can run every frame. */
export function updateHud(stage: number): void
{
    if (!hud || !moths || !stageLine) {return;}
    const here = tally(stage);
    const chapter = tally();
    const name = required(level.stages[stage], "the stage").name;
    const count = `${String(here.caught)}/${String(here.total)}`;
    const total = level.stages.length > 1 ? ` · ${String(chapter.caught)}/${String(chapter.total)}` : "";
    const key = `${count}${total}|${String(stage)}`;
    if (key === shown) {return;}
    shown = key;
    moths.textContent = `Moths ${count}${total}`;
    stageLine.textContent = `${String(stage + 1)}/${String(level.stages.length)} ${name}`;
    // A catch (not a new stage or a fresh run) bumps the counter.
    if (chapter.caught > lastCaught && lastCaught >= 0)
    {
        const lift = -3 * (Number(document.documentElement.style.getPropertyValue("--ui")) || 1);
        hud.querySelector(".row")?.animate(
            [{ transform: "none" }, { transform: `translateY(${String(lift)}px)` }, { transform: "none" }],
            { duration: 450, easing: "steps(3)" },
        );
    }
    lastCaught = chapter.caught;
}
