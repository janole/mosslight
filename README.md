# Mosslight

**[Play it in your browser](https://janole.github.io/mosslight/)** · stages alone: [Long Crossing](https://janole.github.io/mosslight/?stage=crossing) · [Grove](https://janole.github.io/mosslight/?stage=grove) · [Fallen Wood](https://janole.github.io/mosslight/?stage=fallen) · [High Pass](https://janole.github.io/mosslight/?stage=mountains) · [Walled Town](https://janole.github.io/mosslight/?stage=city)

Cross a wooden bridge at sunset, jump the break in the forest path, climb into the ruined stone arch, cross the aqueduct's water on its hanging ropes, hop the brook's rocks and climb the terrace under the gate arch at the end of the stage. A shower passes over on the way. That is the Long Crossing, the first of the chapter's three stages. The Grove follows through a meadow of fireflies, over a fallen log across a ravine, across a pond on stepping stones and up a hollow stump, and the Fallen Wood crosses the same kinds of ground in variants of its own (a lower ravine, a brook climbed on rising rocks, the aqueduct further along its course, where a waterfall pours from a breach in the old channel on its crown), then a deadfall of two trunks over a gorge, and ends on top of a ruined tower. Reaching a stage's finish fades to dusk and opens the next under a small chapter card naming it. A fourth stage, the High Pass, already plays on its own (`?stage=mountains`, below) until a second chapter takes it up: up through snowy pines, over a rope bridge whose middle planks are gone, across a frozen stream on two ice floes, up a cliff face ledge by ledge and across a cleft to a rock pillar, past a snowman in the pinewood, to a hut by the pass with smoke rising from its chimney, climbed by a ladder propped against its pitched roof. A fifth, the Walled Town (`?stage=city`), plays on its own the same way: through the city gate at dusk, over the rooftops and a canal, down a market street under bunting and lanterns, along the eaves by their drainpipes and up the bell tower.

Open `dist/index.html` directly in a desktop browser. It is one self-contained file: the game draws its pixel art locally and plays offline, with networking off. Build it once with `pnpm install` and `pnpm run build` (see below), then copy that single file anywhere. Watch the demonstration loop, or press a movement key to start a fresh run.

The view fills the window, centred, at a whole number of screen pixels per game pixel when that fits well and filling the window exactly when it would leave too much unused (a tablet, say). Along its top the moths caught (this stage, then the chapter) sit on the left and the stage on the right; a card names each stage as it opens. The controls bar lists the keys in the black margin under the view when it fits there, or over the view's bottom edge when it doesn't; each of move, jump and net dims once you have used it, and when all three have been used the bar fades away. All text on screen is drawn in Mosslight's own pixel font, on pixel-art signs: a banner for "Press any key to play", key caps in the bar and a chalkboard for the moth journal.

| Action | Keys |
| --- | --- |
| Move | Left and Right arrows or A and D |
| Jump | Space: the longer you hold it, the higher the jump, up to full height. Keep holding it on the way down and the cape opens for a soft, longer glide. A press just after running off a ledge still jumps, and one just before landing jumps on landing |
| Climb | Hold Up or W at the handholds on the left edge of a stone landing, a hollow stump, a ruined tower or the town's bell tower, at a ladder or a drainpipe on a town house, or to grab and climb a hanging rope |
| Leave a rope | Press Space to leap off in the direction you hold, or let go of Up to drop |
| Dash | Press Shift to burst in the direction you face |
| Swing the net | Press X: on the ground (or right at takeoff) a forehand ahead of the chest, in the air a serve up over the head; on the ground with a glowworm low ahead, a low sweep over the ground. Not on a rope or while climbing |
| Moth journal | Press J to open or close it (Escape closes it too); Left and Right or A and D turn its pages. Play pauses while it is open |
| Mute | Press M to mute or unmute the sound (a soundtrack that starts with your first key press and follows the scene, the hour and the weather); the choice is kept across reloads where the browser allows |

Moths flutter along the way, seven to nine a stage, some at chest height and some high enough to need a jump and a serve. Common brown dusk moths wander everywhere. The forest stages add a pink and yellow rosy maple moth and, off the main line between ropes or over a drop, a rare olive hawk moth that hovers and bolts. The Fallen Wood adds owlets, which sit in bark colours on tree trunks and fly off when you come close or dash nearby, or fly about and keep their distance (stand still under one, then jump and serve), and a rare pale green luna moth circling the glint at the waterfall's lip. The rare moths are shy: come near one in the dark and it darts up and away, out of reach. Carry a glowworm to it instead (below), and its light draws the moth down into a slow spiral around you, where the net can reach it. A swept moth is caught in a burst of sparkles, and the counter in the top-left corner of the view (the stage's tally and the chapter's, "Moths 3/7 · 8/23") hops up by one; the card at the end of the chapter shows the whole chapter's. The moth journal has a page for each species, blank until you catch one: its portrait, its name, where it lives, how it flies and how many of the chapter's you have caught, under the chapter's total. Like the catches, it lasts for the run. When the shower comes, the moths fly to the trunk of the nearest big tree and rest there until it clears.

Glowworms glow on logs, banks, rocks and stump sides: one on the aqueduct's near bank in the first stage, three or four in each of the others, each a greenish point with a slowly pulsing halo. They don't fly: press X on the ground as you come up to one and the net sweeps low and scoops it up. A caught glowworm goes into a little jar on the traveler's belt, which glows from then on, and its spot goes dark. The jar holds one, and its light draws the stage's rare moth in and the other moths a little closer. Glowworms are light, not moths, so the moth tallies and the journal leave them out. The jar's glowworm lasts through a respawn and is let go when you go on to the next stage, so each stage's rare moth needs a glowworm from its own stage.

A missed jump returns you to the last checkpoint, never much more than a screen back: in the first stage the bridge approach, the path before the gap, the glade past the ruins, the bank before the aqueduct, the bank before the brook, or the path to the terrace; in the others the bank before each ravine, gorge, pond, stump, crossing or tower.

What restarts when:

- **A fresh run** (the page opening, a key taking over from the demonstration, or the end of the chapter) starts at the first stage's bridge, dry, with no moths caught, an empty jar and the stage 1 card.
- **The demonstration loop** plays the whole chapter, swinging at moths it passes, then starts a fresh run the same way.
- **A respawn** after a miss returns you to the checkpoint and nothing else: the shower carries on where it was, caught moths stay caught and the jar keeps its glowworm.
- **The hour** never restarts: the sun sets, night falls and dawn returns on a slow loop of about three minutes, whatever the route.
- **Between stages** the scene clock, the weather and the caught moths carry on too. The shower comes about every 50 seconds, so at running pace each stage meets it at a different place.

## Working on the game

You need Node 22 or newer and pnpm (`corepack enable` picks up the pinned version). `pnpm install`, then `pnpm run build` writes the playable game to `dist/index.html`. [CONTRIBUTING.md](CONTRIBUTING.md) has the scripts, the checks and the pull-request flow, and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) the module map.

## License

Mosslight is licensed under the [Functional Source License, Version 1.1, ALv2 Future License](LICENSE) (FSL-1.1-ALv2). Each release becomes available under Apache 2.0 two years after it is published.
