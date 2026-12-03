import { paintPortrait, speciesTally, tally } from "./creatures.ts";
import type { CreatureKind } from "./types.ts";

// The moth journal: J opens it over the game and pauses play, one page per species living in this
// level, blank until one is caught this run. Left and Right (or A and D) turn the pages; J or
// Escape closes it.

interface Entry {
    name: string;
    lives: string;
    flies: string;
}
const entries: Record<CreatureKind, Entry> = {
    duskMoth: {
        name: "Dusk moth",
        lives: "Common all through the forest, from chest height up to where a serve reaches.",
        flies: "At dusk, wandering around one spot. Shelters on a tree trunk in the rain.",
    },
    rosyMaple: {
        name: "Rosy maple moth",
        lives: "Under the Long Crossing's arch and over the Grove's meadow.",
        flies: "At dusk, wandering like the dusk moth. Shelters on a tree trunk in the rain.",
    },
    hawkMoth: {
        name: "Hawk moth",
        lives: "Rare. Between the aqueduct's ropes, and high over the drop past the hollow stump.",
        flies: "At dusk, hovering on humming wings, then bolting off.",
    },
    owlet: {
        name: "Owlet",
        lives: "On tree trunks in the Fallen Wood, and over the far bank of its low ravine.",
        flies: "Rests in bark colours and flies off when you come close. Some keep their distance.",
    },
    luna: {
        name: "Luna moth",
        lives: "Rare. At the waterfall's lip in the Fallen Wood, reached from the ropes.",
        flies: "At dusk, circling the glint of the falling water.",
    },
};
const kinds = (Object.keys(entries) as CreatureKind[]).filter(kind => speciesTally(kind).total > 0);

const journal = document.getElementById("journal");
const heading = journal?.querySelector("strong");
const portrait = journal?.querySelector("canvas")?.getContext("2d");
const [name, lives, flies, count, page] = Array.from(journal?.querySelectorAll("span") ?? []);
let open = false;
let turned = 0;

function show(): void
{
    const kind = kinds[turned];
    if (!journal || !heading || !portrait || !name || !lives || !flies || !count || !page || !kind) {return;}
    const moths = tally();
    heading.textContent = `Moth journal · Moths ${String(moths.caught)}/${String(moths.total)}`;
    const seen = speciesTally(kind);
    const entry = entries[kind];
    const known = seen.caught > 0;
    portrait.canvas.classList.toggle("blank", !known);
    if (known) {paintPortrait(portrait, kind);}
    else {portrait.clearRect(0, 0, portrait.canvas.width, portrait.canvas.height);}
    name.textContent = known ? entry.name : "Not yet caught";
    lives.textContent = known ? entry.lives : "";
    flies.textContent = known ? entry.flies : "";
    count.textContent = known ? `Caught ${String(seen.caught)} of ${String(seen.total)}` : "";
    page.textContent = `Page ${String(turned + 1)} of ${String(kinds.length)} · ← → turn · J close`;
    journal.hidden = false;
}

function close(): void
{
    open = false;
    if (journal) {journal.hidden = true;}
}

// Turns to the next page (1) or the previous (-1), round the ends.
function turn(by: 1 | -1): void
{
    turned = (turned + kinds.length + by) % kinds.length;
    show();
}

// Handles a key while the journal is open, or J while it is closed.
function press(code: string): void
{
    if (code === "KeyJ" && !open)
    {
        open = true;
        show();
    }
    else if (code === "KeyJ" || code === "Escape") {close();}
    else if (code === "ArrowLeft" || code === "KeyA") {turn(-1);}
    else if (code === "ArrowRight" || code === "KeyD") {turn(1);}
}

// Listens before the game's own keys, and keeps every key from them while the journal is open, so
// turning a page doesn't steer the traveler and J never takes over the demonstration.
window.addEventListener(
    "keydown",
    event =>
    {
        if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) {return;}
        if (event.code !== "KeyJ" && !open) {return;}
        event.preventDefault();
        event.stopImmediatePropagation();
        if (!event.repeat) {press(event.code);}
    },
    { capture: true },
);

/** Whether the journal is open, which pauses play. */
export function journalOpen(): boolean
{
    return open;
}
