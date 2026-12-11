import { required } from "./assert.ts";
import type { Creature, Glowworm, Landing, Level, Point, Rect, SeededRect, Segment, StagePlan } from "./types.ts";

// The stages, built from segments: each holds its geometry, checkpoints, jump edges, climb zones,
// creatures, glowworms and seeded art. Assembly lays them end to end, each entry aligned with the
// previous exit, and the demo follows the jump edges and climb zones. A rope is a climb zone
// hung from an anchor, with no ledge.
//
// Coordinates in a segment are relative to its left edge. Entry and exit are ground heights there.
//
// Each piece of art draws from its own seed. The crossing was once painted from one random stream
// per kind (banks 6724, bridge and landing 32814, ruins 5521), so the large seeds below are where
// that stream stood when the piece began: they keep the art pixel-identical. New pieces can use
// any seed.
// A dusk moth at home in a segment: at chest height (y 18 above the ground) the forehand on the run
// reaches it; higher up (and always over tall grass, which hides it) it takes a jump and a serve.
function duskMoth(x: number, y: number, seed: number): Creature
{
    return { x, y, kind: "duskMoth", behaviour: "wander", seed };
}
// The forest's uncommon rosy maple moth wanders like the dusk moth; its rare hawk moth darts about
// a home off the main line, shy of the traveler until a glowworm's light draws it in.
function rosyMaple(x: number, y: number, seed: number): Creature
{
    return { x, y, kind: "rosyMaple", behaviour: "wander", seed };
}
function hawkMoth(x: number, y: number, seed: number): Creature
{
    return { x, y, kind: "hawkMoth", behaviour: "dart", seed };
}
// The deep forest's uncommon owlet perches on a trunk (x, y on its bark) or flies and keeps its
// distance; its rare luna moth circles the light at (x, y), as shy as the hawk moth.
function owlet(x: number, y: number, behaviour: "perch" | "flee", seed: number): Creature
{
    return { x, y, kind: "owlet", behaviour, seed };
}
function luna(x: number, y: number, seed: number): Creature
{
    return { x, y, kind: "luna", behaviour: "light", seed };
}
// A dusk moth circling the light at (x, y): a street lantern's lamp, 5 px east of its post and 31 px
// up, or the bell in its belfry.
function lampMoth(x: number, y: number, seed: number): Creature
{
    return { x, y, kind: "duskMoth", behaviour: "light", seed };
}
// A glowworm on the surface at (x, y): on a bank, a log or a rock top, or low on a stump's side, so
// a low sweep from the ground beside it reaches it.
function glowworm(x: number, y: number, seed: number): Glowworm
{
    return { x, y, seed };
}

const bridge: Segment = {
    width: 432,
    entryY: 180,
    exitY: 180,
    checkpoints: [{ x: 74, y: 180 }],
    banks: [{ x: 0, y: 180, width: 98, height: 90, seed: 6724 }],
    rivers: [{ x: 98, y: 227, width: 334, height: 43, seed: 842 }],
    decks: [{ x: 98, y: 180, width: 334, height: 7, postBase: 240, seed: 32814 }],
    trees: [{ x: -16, y: 180, scale: 0.8, facing: -1, seed: 438 }],
};
const gap: Segment = {
    width: 220,
    entryY: 180,
    exitY: 170,
    checkpoints: [{ x: 20, y: 180 }],
    banks: [{ x: 0, y: 180, width: 188, height: 90, seed: 2679794783 }],
    jumpEdges: [{ x: 188, y: 180 }],
    trees: [{ x: 19, y: 180, scale: 1.05, facing: 1, seed: 811 }],
    creatures: [duskMoth(80, 162, 1.3)],
    // Ruins sit in gaps of the big trees: the arch under open sky on this bank, and on the next
    // the pier and stump either side of the east trunk and below its lowest limbs.
    ruins: [{ kind: "brokenArch", x: 108, y: 180, seed: 5521 }],
};
const sanctuary: Segment = {
    width: 388,
    entryY: 170,
    exitY: 170,
    banks: [{ x: 0, y: 170, width: 388, height: 100, seed: 2843846676 }],
    landings: [
        {
            x: 202,
            y: 130,
            width: 150,
            height: 40,
            seed: 4214308772,
            holds: [{ x: 188, y: 127, width: 14, height: 43 }],
        },
    ],
    arches: [{ x: 202, y: 81, width: 150, height: 49, seed: 46295374 }],
    trees: [
        { x: 82, y: 170, scale: 0.76, facing: -1, seed: 362 },
        { x: 379, y: 170, scale: 0.96, facing: 1, seed: 995 },
    ],
    ruins: [
        { kind: "pier", x: 28, y: 170, seed: 1383962893 },
        { kind: "wall", x: 106, y: 170, seed: 1059918501 },
        { kind: "rubble", x: 179, y: 170, seed: 3706619604 },
    ],
    // The rosy maple moth wanders at chest height over the landing, under the arch.
    creatures: [duskMoth(60, 134, 2.7), rosyMaple(286, 112, 3.4)],
};
// The aqueduct carries the path over water too wide to jump. Two ropes hang from the soffit of its
// arch: grab one with Up on the way past, climb, and leap on to the next.
const aqueduct: Segment = {
    width: 400,
    entryY: 170,
    exitY: 170,
    checkpoints: [{ x: 16, y: 170 }],
    banks: [
        { x: 0, y: 170, width: 120, height: 100, seed: 7101 },
        { x: 270, y: 170, width: 130, height: 100, seed: 7102 },
    ],
    rivers: [{ x: 120, y: 227, width: 150, height: 43, seed: 7103 }],
    jumpEdges: [{ x: 120, y: 170 }],
    // Rope anchors sit on the arch's soffit, 30 px either side of its crown.
    arches: [{ x: 105, y: 50, width: 180, height: 120, seed: 7104 }],
    ropes: [
        { x: 165, y: 74, length: 124 },
        { x: 225, y: 74, length: 124 },
    ],
    trees: [{ x: 388, y: 170, scale: 0.9, facing: -1, seed: 7105 }],
    ruins: [{ kind: "pier", x: 318, y: 170, seed: 7106 }],
    // The first stage's one glowworm, on the near bank: carried up the ropes, its light draws the
    // hawk moth darting in the arch's opening between the rope tops in to the traveler.
    glowworms: [glowworm(64, 170, 2.9)],
    creatures: [hawkMoth(195, 90, 14.2)],
};

// A quiet walk between the ruins and the aqueduct: open forest floor, a fallen wall and a pier.
const glade: Segment = {
    width: 280,
    entryY: 170,
    exitY: 170,
    checkpoints: [{ x: 40, y: 170 }],
    banks: [{ x: 0, y: 170, width: 280, height: 100, seed: 7201 }],
    trees: [
        { x: 120, y: 170, scale: 0.86, facing: 1, seed: 7202 },
        { x: 262, y: 170, scale: 0.7, facing: -1, seed: 7203 },
    ],
    ruins: [
        { kind: "rubble", x: 58, y: 170, seed: 7204 },
        { kind: "wall", x: 176, y: 170, seed: 7205 },
    ],
    creatures: [duskMoth(86, 152, 3.1), duskMoth(214, 136, 4.6)],
};
// A brook below the aqueduct, crossed on two mossy rocks: up onto the first, down onto the second,
// down again to the far bank. Each gap is a plain jump; a miss returns to the bank before it.
const brook: Segment = {
    width: 390,
    entryY: 170,
    exitY: 170,
    checkpoints: [{ x: 30, y: 170 }],
    banks: [
        { x: 0, y: 170, width: 140, height: 100, seed: 7301 },
        { x: 175, y: 158, width: 35, height: 112, seed: 7302 },
        { x: 245, y: 164, width: 35, height: 106, seed: 7303 },
        { x: 315, y: 170, width: 75, height: 100, seed: 7304 },
    ],
    rivers: [{ x: 140, y: 196, width: 175, height: 74, seed: 7305 }],
    jumpEdges: [
        { x: 140, y: 170 },
        { x: 210, y: 158 },
        { x: 280, y: 164 },
    ],
    trees: [{ x: 72, y: 170, scale: 1, facing: 1, seed: 7306 }],
    ruins: [{ kind: "pier", x: 350, y: 170, seed: 7307 }],
    creatures: [duskMoth(40, 152, 5.2)],
};
// The end of the stage: a high stone terrace under a gate arch, climbed by its handholds, with the
// finish on top. The path carries on past it at ground level, so stages can follow.
const overlook: Segment = {
    width: 380,
    entryY: 170,
    exitY: 170,
    finish: { x: 290, y: 120 },
    checkpoints: [{ x: 24, y: 170 }],
    banks: [{ x: 0, y: 170, width: 380, height: 100, seed: 7401 }],
    landings: [
        {
            x: 200,
            y: 120,
            width: 130,
            height: 50,
            seed: 7402,
            holds: [{ x: 186, y: 117, width: 14, height: 53 }],
        },
    ],
    arches: [{ x: 200, y: 40, width: 130, height: 80, seed: 7403 }],
    trees: [
        { x: 96, y: 170, scale: 0.92, facing: -1, seed: 7404 },
        { x: 368, y: 170, scale: 1.1, facing: 1, seed: 7405 },
    ],
    ruins: [{ kind: "brokenArch", x: 130, y: 170, seed: 7406 }],
};

// The newer forest segments.

// A quiet field of tall grass that fireflies rise from as the light goes.
const meadow: Segment = {
    width: 320,
    entryY: 170,
    exitY: 170,
    checkpoints: [{ x: 30, y: 170 }],
    banks: [{ x: 0, y: 170, width: 320, height: 100, seed: 8101 }],
    meadows: [{ x: 56, y: 170, width: 224, height: 30, seed: 8102 }],
    trees: [{ x: 300, y: 170, scale: 0.9, facing: -1, seed: 8103 }],
    ruins: [{ kind: "rubble", x: 50, y: 170, seed: 8104 }],
    creatures: [duskMoth(110, 134, 6.4), rosyMaple(168, 126, 15.1), duskMoth(226, 130, 7.9)],
};
// A fallen trunk bridges most of a ravine; jump up from its broken crown to the far lip. A miss
// falls into the ravine and returns to the bank before the log.
const ravine: Segment = {
    width: 300,
    entryY: 170,
    exitY: 158,
    checkpoints: [{ x: 24, y: 170 }],
    banks: [
        { x: 0, y: 170, width: 110, height: 100, seed: 8201 },
        { x: 262, y: 158, width: 38, height: 112, seed: 8202 },
    ],
    // The root plate rests on the near lip, so the log's top meets the path.
    logs: [{ x: 88, y: 170, width: 142, height: 11, seed: 8203 }],
    ravines: [{ x: 110, y: 176, width: 152, height: 94, seed: 8205 }],
    jumpEdges: [{ x: 230, y: 170 }],
    trees: [{ x: 44, y: 170, scale: 0.82, facing: -1, seed: 8204 }],
    // Glowworms on the log's mossy top and on the far lip.
    glowworms: [glowworm(150, 170, 1.1), glowworm(276, 158, 2.4)],
};
// A pond crossed on three mossy stepping stones of uneven heights. Each stone is wide enough that
// a jump from the edge before it lands short of its far edge.
const pond: Segment = {
    width: 400,
    entryY: 170,
    exitY: 170,
    checkpoints: [{ x: 24, y: 170 }],
    banks: [
        { x: 0, y: 170, width: 96, height: 100, seed: 8301 },
        { x: 316, y: 170, width: 84, height: 100, seed: 8302 },
    ],
    rivers: [{ x: 96, y: 196, width: 220, height: 74, seed: 8303 }],
    stones: [
        { x: 126, y: 180, width: 34, height: 19, seed: 8304 },
        { x: 190, y: 176, width: 32, height: 23, seed: 8305 },
        { x: 252, y: 182, width: 34, height: 17, seed: 8306 },
    ],
    jumpEdges: [
        { x: 96, y: 170 },
        { x: 160, y: 180 },
        { x: 222, y: 176 },
        { x: 286, y: 182 },
    ],
    trees: [{ x: 364, y: 170, scale: 0.95, facing: -1, seed: 8307 }],
    glowworms: [glowworm(338, 170, 3.7)],
};
// A hollow stump stands at the edge of a drop. Climb its handholds and leap from the top: the far
// bank is too far to reach from the path, and a walk off the top falls short.
const hollow: Segment = {
    width: 380,
    entryY: 170,
    exitY: 182,
    checkpoints: [{ x: 20, y: 170 }],
    banks: [
        { x: 0, y: 170, width: 214, height: 100, seed: 8401 },
        { x: 280, y: 182, width: 100, height: 88, seed: 8402 },
    ],
    stumps: [
        {
            x: 150,
            y: 124,
            width: 64,
            height: 46,
            seed: 8403,
            holds: [{ x: 136, y: 121, width: 14, height: 49 }],
        },
    ],
    ravines: [{ x: 214, y: 186, width: 66, height: 84, seed: 8407 }],
    jumpEdges: [{ x: 214, y: 124 }],
    trees: [
        { x: 66, y: 170, scale: 0.88, facing: 1, seed: 8404 },
        { x: 352, y: 182, scale: 0.8, facing: -1, seed: 8405 },
    ],
    ruins: [{ kind: "pier", x: 300, y: 182, seed: 8406 }],
    // A glowworm low on the stump's side, swept from the foot of its handholds.
    glowworms: [glowworm(148, 165, 4.2)],
    // The hawk moth darts over the drop; with a glowworm in the jar it comes down to the stump's top.
    creatures: [duskMoth(40, 152, 8.3), hawkMoth(240, 78, 16.7)],
};

// Variants for the third stage: the same kinds of crossing with their own heights, gaps and art,
// so the stage reads apart from the first two.

// A quiet way in under two big trees, past a fallen wall.
const thicket: Segment = {
    width: 300,
    entryY: 170,
    exitY: 170,
    checkpoints: [{ x: 30, y: 170 }],
    banks: [{ x: 0, y: 170, width: 300, height: 100, seed: 9101 }],
    trees: [
        { x: -10, y: 170, scale: 0.9, facing: 1, seed: 9102 },
        { x: 160, y: 170, scale: 1.15, facing: -1, seed: 9103 },
    ],
    ruins: [
        { kind: "wall", x: 70, y: 170, seed: 9104 },
        { kind: "pier", x: 250, y: 170, seed: 9105 },
    ],
    // An owlet perches on the big tree's trunk.
    creatures: [duskMoth(100, 152, 9.6), owlet(163, 146, "perch", 17.3)],
};
// A shorter log over a ravine whose far lip is lower: a longer jump down from its crown.
const lowRavine: Segment = {
    width: 300,
    entryY: 170,
    exitY: 182,
    checkpoints: [{ x: 24, y: 170 }],
    banks: [
        { x: 0, y: 170, width: 110, height: 100, seed: 9201 },
        { x: 250, y: 182, width: 50, height: 88, seed: 9202 },
    ],
    logs: [{ x: 88, y: 170, width: 118, height: 11, seed: 9203 }],
    ravines: [{ x: 110, y: 186, width: 140, height: 84, seed: 9204 }],
    jumpEdges: [{ x: 206, y: 170 }],
    trees: [
        { x: 60, y: 170, scale: 0.75, facing: 1, seed: 9205 },
        { x: 284, y: 182, scale: 0.95, facing: -1, seed: 9206 },
    ],
    glowworms: [glowworm(130, 170, 5.6)],
};
// A brook climbed on two rocks, each higher than the last, then down to the far bank.
const risingBrook: Segment = {
    width: 400,
    entryY: 170,
    exitY: 158,
    checkpoints: [{ x: 30, y: 170 }],
    banks: [
        { x: 0, y: 170, width: 120, height: 100, seed: 9301 },
        { x: 154, y: 160, width: 35, height: 110, seed: 9302 },
        { x: 223, y: 150, width: 35, height: 120, seed: 9303 },
        { x: 292, y: 158, width: 108, height: 112, seed: 9304 },
    ],
    rivers: [{ x: 120, y: 196, width: 172, height: 74, seed: 9305 }],
    jumpEdges: [
        { x: 120, y: 170 },
        { x: 189, y: 160 },
        { x: 258, y: 150 },
    ],
    trees: [
        { x: 60, y: 170, scale: 1.05, facing: -1, seed: 9306 },
        { x: 384, y: 158, scale: 0.8, facing: 1, seed: 9307 },
    ],
    ruins: [{ kind: "rubble", x: 330, y: 158, seed: 9308 }],
    // A glowworm on the first rock's top, swept on the way up the brook.
    glowworms: [glowworm(172, 160, 6.3)],
    creatures: [duskMoth(350, 140, 10.2)],
};
// A rest in two patches of tall grass.
const glen: Segment = {
    width: 300,
    entryY: 170,
    exitY: 170,
    checkpoints: [{ x: 40, y: 170 }],
    banks: [{ x: 0, y: 170, width: 300, height: 100, seed: 9401 }],
    meadows: [
        { x: 24, y: 170, width: 130, height: 30, seed: 9402 },
        { x: 196, y: 170, width: 84, height: 30, seed: 9403 },
    ],
    trees: [{ x: 176, y: 170, scale: 0.8, facing: 1, seed: 9404 }],
    ruins: [{ kind: "pier", x: 120, y: 170, seed: 9405 }],
    creatures: [duskMoth(90, 132, 11.8), duskMoth(175, 152, 12.5)],
};
// The aqueduct's crossing again, further along its course: its own stones, trees and ruins. A
// stretch of its old channel still stands on the crown and still carries water, which pours through
// a breach in its front between the ropes into the river.
const aqueductFalls: Segment = {
    ...aqueduct,
    banks: [
        { x: 0, y: 170, width: 120, height: 100, seed: 9501 },
        { x: 270, y: 170, width: 130, height: 100, seed: 9502 },
    ],
    rivers: [{ x: 120, y: 227, width: 150, height: 43, seed: 9503 }],
    arches: [{ x: 105, y: 50, width: 180, height: 120, seed: 9504 }],
    falls: [{ x: 188, y: 40, width: 14, height: 187, seed: 9507 }],
    trees: [{ x: 30, y: 170, scale: 0.85, facing: 1, seed: 9505 }],
    ruins: [{ kind: "brokenArch", x: 300, y: 170, seed: 9506 }],
    // The luna moth circles the glint where the water pours from the breach, drawn down to the
    // traveler by a glowworm carried from the rising brook. This crossing's bank has no glowworm.
    glowworms: [],
    creatures: [luna(195, 62, 18.9)],
};

// Pieces only the third stage has.

// Two fallen trunks over a gorge: the first from the near lip, the second wedged higher on an
// earth spur, its crown short of the far lip. A miss falls into the gorge and returns to the bank.
const deadfall: Segment = {
    width: 360,
    entryY: 170,
    exitY: 170,
    checkpoints: [{ x: 24, y: 170 }],
    banks: [
        { x: 0, y: 170, width: 76, height: 100, seed: 9701 },
        { x: 174, y: 156, width: 32, height: 114, seed: 9702 },
        { x: 310, y: 170, width: 50, height: 100, seed: 9703 },
    ],
    logs: [
        { x: 60, y: 170, width: 84, height: 11, seed: 9704 },
        { x: 206, y: 156, width: 74, height: 10, seed: 9705 },
    ],
    ravines: [{ x: 76, y: 176, width: 234, height: 94, seed: 9706 }],
    jumpEdges: [
        { x: 144, y: 170 },
        { x: 280, y: 156 },
    ],
    trees: [
        { x: 30, y: 170, scale: 1.05, facing: -1, seed: 9707 },
        { x: 344, y: 170, scale: 0.8, facing: 1, seed: 9708 },
    ],
    glowworms: [glowworm(236, 156, 7.8)],
    // An owlet on the far bank keeps away from the traveler; a dash startles it off.
    creatures: [owlet(330, 150, "flee", 19.6)],
};
// The end of the third stage: a ruined tower on a broken plinth. Climb the plinth's handholds, then
// the tower's, to the finish on its top. Its crown stands up in a broken corner on the east side.
const ruinedTower: Segment = {
    width: 380,
    entryY: 170,
    exitY: 170,
    checkpoints: [{ x: 24, y: 170 }],
    banks: [{ x: 0, y: 170, width: 380, height: 100, seed: 9801 }],
    landings: [
        {
            x: 170,
            y: 134,
            width: 120,
            height: 36,
            seed: 9802,
            holds: [{ x: 156, y: 131, width: 14, height: 39 }],
        },
    ],
    towers: [
        {
            x: 214,
            y: 74,
            width: 64,
            height: 60,
            seed: 9803,
            holds: [{ x: 200, y: 71, width: 14, height: 63 }],
        },
    ],
    finish: { x: 246, y: 74 },
    trees: [
        { x: 84, y: 170, scale: 1.1, facing: -1, seed: 9804 },
        { x: 360, y: 170, scale: 0.9, facing: 1, seed: 9805 },
    ],
    ruins: [
        { kind: "rubble", x: 140, y: 170, seed: 9806 },
        { kind: "wall", x: 300, y: 170, seed: 9807 },
    ],
    creatures: [duskMoth(56, 152, 13.4), owlet(87, 146, "perch", 20.4)],
};

// The mountain segments, for the snowy mountains scene. Big trees there are drawn as pines.

// A quiet way up through the pines from the valley, at the foot of the snow.
const trailhead: Segment = {
    width: 300,
    entryY: 170,
    exitY: 170,
    checkpoints: [{ x: 30, y: 170 }],
    banks: [{ x: 0, y: 170, width: 300, height: 100, seed: 10101 }],
    trees: [
        { x: 8, y: 170, scale: 0.95, facing: 1, seed: 10102 },
        { x: 130, y: 170, scale: 0.7, facing: -1, seed: 10108 },
        { x: 236, y: 170, scale: 1.1, facing: -1, seed: 10103 },
    ],
    // A glowworm in the shelter of the pine's roots.
    glowworms: [glowworm(214, 170, 8.6)],
    creatures: [duskMoth(110, 152, 21.3), duskMoth(190, 134, 22.1)],
};
// A rope bridge over a gorge, its middle planks gone: jump the break from the near half to the far.
// A miss falls into the gorge and returns to the bank before the bridge.
const ropeBridge: Segment = {
    width: 420,
    entryY: 170,
    exitY: 170,
    checkpoints: [{ x: 24, y: 170 }],
    banks: [
        { x: 0, y: 170, width: 110, height: 100, seed: 10201 },
        { x: 330, y: 170, width: 90, height: 100, seed: 10202 },
    ],
    ravines: [{ x: 110, y: 176, width: 220, height: 94, seed: 10203 }],
    ropeBridges: [
        { x: 110, y: 170, width: 90, height: 5, seed: 10204 },
        { x: 236, y: 170, width: 94, height: 5, seed: 10205 },
    ],
    jumpEdges: [{ x: 200, y: 170 }],
    trees: [
        { x: 60, y: 170, scale: 0.85, facing: -1, seed: 10206 },
        { x: 392, y: 170, scale: 0.9, facing: 1, seed: 10207 },
    ],
    // The hawk moth darts over the break; a glowworm from the trailhead draws it down.
    creatures: [hawkMoth(218, 120, 23.7), duskMoth(380, 152, 24.4)],
};
// A frozen stream crossed on two ice floes: down onto the first, a hop to the second, up to the far
// bank. A miss falls through the open water and returns to the bank before the stream.
const frozenStream: Segment = {
    width: 400,
    entryY: 170,
    exitY: 170,
    checkpoints: [{ x: 24, y: 170 }],
    banks: [
        { x: 0, y: 170, width: 110, height: 100, seed: 10301 },
        { x: 290, y: 170, width: 110, height: 100, seed: 10302 },
    ],
    rivers: [{ x: 110, y: 190, width: 180, height: 80, seed: 10303 }],
    floes: [
        { x: 144, y: 184, width: 42, height: 9, seed: 10304 },
        { x: 214, y: 180, width: 42, height: 12, seed: 10305 },
    ],
    jumpEdges: [
        { x: 110, y: 170 },
        { x: 186, y: 184 },
        { x: 256, y: 180 },
    ],
    trees: [
        { x: 46, y: 170, scale: 0.75, facing: 1, seed: 10307 },
        { x: 350, y: 170, scale: 0.9, facing: -1, seed: 10306 },
    ],
    creatures: [duskMoth(330, 152, 25.2)],
};
// A rest under big pines, where someone has built a snowman.
const pinewood: Segment = {
    width: 260,
    entryY: 170,
    exitY: 170,
    checkpoints: [{ x: 40, y: 170 }],
    banks: [{ x: 0, y: 170, width: 260, height: 100, seed: 10401 }],
    trees: [
        { x: 18, y: 170, scale: 0.72, facing: -1, seed: 10404 },
        { x: 100, y: 170, scale: 1.15, facing: 1, seed: 10402 },
        { x: 228, y: 170, scale: 0.8, facing: -1, seed: 10403 },
    ],
    snowmen: [{ x: 160, y: 170, seed: 10405 }],
    creatures: [duskMoth(70, 150, 26.6), duskMoth(180, 136, 27.3)],
};
// A cliff face climbed ledge by ledge on its handholds, then a jump down across a cleft to a rock
// pillar, and off its far side back to the path. A miss falls into the cleft.
const cliff: Segment = {
    width: 380,
    entryY: 170,
    exitY: 170,
    checkpoints: [{ x: 24, y: 170 }],
    banks: [
        { x: 0, y: 170, width: 260, height: 100, seed: 10501 },
        { x: 300, y: 104, width: 44, height: 166, seed: 10502 },
        { x: 344, y: 170, width: 36, height: 100, seed: 10503 },
    ],
    ravines: [{ x: 260, y: 176, width: 40, height: 94, seed: 10504 }],
    crags: [
        { x: 120, y: 134, width: 80, height: 36, seed: 10505, holds: [{ x: 106, y: 131, width: 14, height: 39 }] },
        { x: 200, y: 98, width: 60, height: 72, seed: 10506, holds: [{ x: 186, y: 95, width: 14, height: 39 }] },
    ],
    jumpEdges: [{ x: 260, y: 98 }],
    trees: [
        { x: 40, y: 170, scale: 0.9, facing: 1, seed: 10507 },
        { x: 362, y: 170, scale: 0.7, facing: -1, seed: 10508 },
    ],
};
// The end of the mountain stage: a hut by the pass under a pitched roof, climbed by a ladder
// propped against the roof's west slope, with the finish on its ridge. A cairn beside it marks the pass.
const hutPass: Segment = {
    width: 380,
    entryY: 170,
    exitY: 170,
    checkpoints: [{ x: 24, y: 170 }],
    banks: [{ x: 0, y: 170, width: 380, height: 100, seed: 10601 }],
    huts: [{ x: 198, y: 112, width: 28, height: 58, seed: 10602, holds: [{ x: 184, y: 109, width: 14, height: 61 }] }],
    finish: { x: 212, y: 112 },
    trees: [
        { x: 70, y: 170, scale: 1, facing: -1, seed: 10603 },
        { x: 356, y: 170, scale: 0.85, facing: 1, seed: 10604 },
    ],
    creatures: [duskMoth(120, 152, 29.1)],
};

// The town's segments, for the city scene. Big trees there are drawn as half-timbered house fronts
// standing behind the street, and banks as cobbles.

// The way in: a paved road to the city gate and through its archway, between two towers.
const townGate: Segment = {
    width: 340,
    entryY: 170,
    exitY: 170,
    checkpoints: [{ x: 30, y: 170 }],
    banks: [{ x: 0, y: 170, width: 340, height: 100, seed: 11101 }],
    gates: [{ x: 130, y: 64, width: 124, height: 106, seed: 11102 }],
    lanterns: [{ x: 286, y: 170, seed: 11103 }],
    trees: [{ x: 322, y: 170, scale: 0.9, facing: 1, seed: 11104 }],
    // A glowworm in the weeds at the foot of the gate's east tower.
    glowworms: [glowworm(240, 170, 9.4)],
    creatures: [duskMoth(100, 152, 31.2), lampMoth(291, 139, 32.6)],
};
// Over the rooftops: up a ladder, a jump up across an alley, then down across the canal to a
// boathouse roof. A miss in the alley only costs the climb up the next house's drainpipe; a miss
// over the canal returns to the roof before it.
const rooftops: Segment = {
    width: 470,
    entryY: 170,
    exitY: 170,
    checkpoints: [
        { x: 20, y: 170 },
        { x: 250, y: 114 },
    ],
    banks: [
        { x: 0, y: 170, width: 300, height: 100, seed: 11201 },
        { x: 354, y: 170, width: 116, height: 100, seed: 11202 },
    ],
    rivers: [{ x: 300, y: 204, width: 54, height: 66, seed: 11203 }],
    houses: [
        { x: 70, y: 124, width: 90, height: 46, seed: 11204, climb: "ladder", holds: [{ x: 56, y: 121, width: 14, height: 49 }] },
        { x: 190, y: 114, width: 110, height: 56, seed: 11205, climb: "pipe", holds: [{ x: 176, y: 111, width: 14, height: 59 }] },
        { x: 354, y: 140, width: 76, height: 30, seed: 11206, holds: [] },
    ],
    jumpEdges: [
        { x: 160, y: 124 },
        { x: 300, y: 114 },
    ],
    lanterns: [{ x: 36, y: 170, seed: 11207 }],
    trees: [{ x: 462, y: 170, scale: 0.8, facing: -1, seed: 11208 }],
    // The hawk moth darts over the canal; a glowworm from the gate draws it down.
    creatures: [hawkMoth(327, 84, 33.9)],
};
// A rest in the market street: stalls under striped awnings, pennants strung between the houses
// and lanterns the moths circle.
const market: Segment = {
    width: 380,
    entryY: 170,
    exitY: 170,
    checkpoints: [{ x: 30, y: 170 }],
    banks: [{ x: 0, y: 170, width: 380, height: 100, seed: 11301 }],
    stalls: [
        { x: 66, y: 138, width: 56, height: 32, seed: 11302 },
        { x: 168, y: 134, width: 64, height: 36, seed: 11303 },
        { x: 268, y: 140, width: 52, height: 30, seed: 11304 },
    ],
    bunting: [
        { x: 34, y: 94, width: 132, height: 12, seed: 11305 },
        { x: 204, y: 90, width: 140, height: 12, seed: 11306 },
    ],
    lanterns: [
        { x: 146, y: 170, seed: 11307 },
        { x: 248, y: 170, seed: 11308 },
    ],
    trees: [
        { x: 20, y: 170, scale: 0.95, facing: -1, seed: 11309 },
        { x: 186, y: 170, scale: 1.1, facing: 1, seed: 11310 },
        { x: 352, y: 170, scale: 1, facing: -1, seed: 11311 },
    ],
    // A glowworm in a crack of the cobbles by the last stall.
    glowworms: [glowworm(336, 170, 10.7)],
    creatures: [duskMoth(46, 152, 34.5), lampMoth(151, 139, 35.8), duskMoth(250, 126, 36.4)],
};
// Along the eaves: up a drainpipe, a jump down across an alley and a jump up across the next. Each
// house has a drainpipe on its west wall, so a miss lands in the alley and climbs out of it.
const eaves: Segment = {
    width: 440,
    entryY: 170,
    exitY: 170,
    checkpoints: [{ x: 20, y: 170 }],
    banks: [{ x: 0, y: 170, width: 440, height: 100, seed: 11401 }],
    houses: [
        { x: 60, y: 104, width: 90, height: 66, seed: 11402, climb: "pipe", holds: [{ x: 46, y: 101, width: 14, height: 69 }] },
        { x: 184, y: 116, width: 78, height: 54, seed: 11403, climb: "pipe", holds: [{ x: 170, y: 113, width: 14, height: 57 }] },
        { x: 294, y: 106, width: 86, height: 64, seed: 11404, climb: "pipe", holds: [{ x: 280, y: 103, width: 14, height: 67 }] },
    ],
    jumpEdges: [
        { x: 150, y: 104 },
        { x: 262, y: 116 },
    ],
    trees: [{ x: 424, y: 170, scale: 0.8, facing: 1, seed: 11405 }],
    // A glowworm in the moss on the middle roof.
    glowworms: [glowworm(240, 116, 11.3)],
    creatures: [duskMoth(222, 90, 37.1)],
};
// The end of the town's stage: the bell tower. A ladder to the sexton's roof, then the handholds up
// the shaft to the belfry, with the finish under the bell.
const belfry: Segment = {
    width: 400,
    entryY: 170,
    exitY: 170,
    checkpoints: [{ x: 24, y: 170 }],
    banks: [{ x: 0, y: 170, width: 400, height: 100, seed: 11501 }],
    houses: [{ x: 150, y: 132, width: 64, height: 38, seed: 11502, climb: "ladder", holds: [{ x: 136, y: 129, width: 14, height: 41 }] }],
    bellTowers: [{ x: 214, y: 84, width: 64, height: 86, seed: 11503, holds: [{ x: 200, y: 81, width: 14, height: 51 }] }],
    finish: { x: 246, y: 84 },
    lanterns: [{ x: 110, y: 170, seed: 11504 }],
    trees: [
        { x: 54, y: 170, scale: 1, facing: -1, seed: 11505 },
        { x: 350, y: 170, scale: 0.9, facing: 1, seed: 11506 },
    ],
    // A moth circles the bell, a jump and a serve above the belfry floor.
    creatures: [duskMoth(50, 152, 38.2), lampMoth(246, 48, 39.6)],
};

/** How far above the soles a hanging traveler's hands are. */
export const ropeReach = 22;

// A short step between stages, from where the last stage ended to where the next one starts (the
// bridge stands 10 px lower than the terrace), so a chapter never climbs off the top of the screen.
// The fade between stages hides it.
function step(exitY: number): Segment
{
    return {
        width: 60,
        entryY: 170,
        exitY,
        banks: [
            { x: 0, y: 170, width: 30, height: 100, seed: 61 },
            { x: 30, y: exitY, width: 30, height: 270 - exitY, seed: 62 },
        ],
    };
}

/** Lays stages end to end with a step between, each keeping its scene and finishing where its last segment says. */
export function assemble(plans: StagePlan[]): Level
{
    const stage: Level = {
        width: 0,
        height: 270,
        stages: [],
        banks: [],
        decks: [],
        rivers: [],
        landings: [],
        arches: [],
        ruins: [],
        trees: [],
        ropes: [],
        logs: [],
        ravines: [],
        stones: [],
        stumps: [],
        meadows: [],
        falls: [],
        towers: [],
        ropeBridges: [],
        floes: [],
        crags: [],
        huts: [],
        snowmen: [],
        houses: [],
        gates: [],
        stalls: [],
        bunting: [],
        lanterns: [],
        bellTowers: [],
        creatures: [],
        glowworms: [],
        checkpoints: [],
        jumpEdges: [],
        climbZones: [],
        solids: [],
    };
    // The banks of a town stage, which are paved.
    const paved = new Set<SeededRect>();
    let ground = plans[0]?.segments[0]?.entryY ?? 0;
    // Lays one segment at the end of the level and returns how it moved local points.
    function lay(segment: Segment): <T extends Point>(p: T) => T
    {
        const dx = stage.width,
            dy = ground - segment.entryY;
        function place<T extends Point>(p: T): T
        {
            return { ...p, x: p.x + dx, y: p.y + dy };
        }
        function placeAll<T extends Point>(into: T[], locals: readonly T[] | undefined, move = place<T>): void
        {
            into.push(...(locals ?? []).map(move));
        }
        // Banks and rivers stand on the floor of the stage, so a raised segment keeps them reaching it.
        function grounded<T extends Rect>(r: T): T
        {
            const placed = place(r);
            return { ...placed, height: Math.max(r.height, stage.height - placed.y) };
        }
        stage.banks.push(...(segment.banks ?? []).map(grounded));
        stage.rivers.push(...(segment.rivers ?? []).map(grounded));
        stage.arches.push(...(segment.arches ?? []).map(place));
        stage.decks.push(...(segment.decks ?? []).map(d => ({ ...place(d), postBase: d.postBase + dy })));
        // Whatever is climbed by its handholds to the ledge at its top.
        function placeClimbed<T extends Landing>(into: T[], locals: readonly T[] | undefined): void
        {
            for (const local of locals ?? [])
            {
                const landing = { ...place(local), holds: local.holds.map(place) };
                into.push(landing);
                stage.climbZones.push(
                    ...landing.holds.map(z => ({ ...z, ledge: { x: landing.x, y: landing.y } })),
                );
            }
        }
        placeClimbed(stage.landings, segment.landings);
        placeClimbed(stage.stumps, segment.stumps);
        placeClimbed(stage.towers, segment.towers);
        placeClimbed(stage.crags, segment.crags);
        placeClimbed(stage.huts, segment.huts);
        placeClimbed(stage.houses, segment.houses);
        placeClimbed(stage.bellTowers, segment.bellTowers);
        for (const rope of (segment.ropes ?? []).map(place))
        {
            stage.ropes.push(rope);
            // Soles may range from where the hands reach the anchor to just past the rope's end.
            stage.climbZones.push({ x: rope.x - 1, y: rope.y + ropeReach, width: 3, height: rope.length - 14 });
        }
        placeAll(stage.logs, segment.logs);
        placeAll(stage.ravines, segment.ravines, grounded);
        placeAll(stage.stones, segment.stones);
        placeAll(stage.meadows, segment.meadows);
        placeAll(stage.falls, segment.falls);
        placeAll(stage.ropeBridges, segment.ropeBridges);
        placeAll(stage.floes, segment.floes);
        placeAll(stage.snowmen, segment.snowmen);
        placeAll(stage.gates, segment.gates);
        placeAll(stage.stalls, segment.stalls);
        placeAll(stage.bunting, segment.bunting);
        placeAll(stage.lanterns, segment.lanterns);
        placeAll(stage.creatures, segment.creatures);
        placeAll(stage.glowworms, segment.glowworms);
        stage.ruins.push(...(segment.ruins ?? []).map(place));
        stage.trees.push(...(segment.trees ?? []).map(place));
        stage.checkpoints.push(...(segment.checkpoints ?? []).map(place));
        stage.jumpEdges.push(...(segment.jumpEdges ?? []).map(place));
        ground = segment.exitY + dy;
        stage.width += segment.width;
        return place;
    }
    for (const [i, { name, scene, segments }] of plans.entries())
    {
        const entryY = required(segments[0], "a stage's first segment").entryY;
        if (i) {lay(step(170 + entryY - ground));}
        const left = stage.width;
        const firstBank = stage.banks.length;
        const places = segments.map(lay);
        if (scene === "city") {for (const bank of stage.banks.slice(firstBank)) {paved.add(bank);}}
        const start = required(segments[0]?.checkpoints?.[0], "a stage's first checkpoint");
        const finish = required(segments.at(-1)?.finish, "a stage's finish");
        stage.stages.push({
            left,
            start: required(places[0], "a stage's first segment")(start),
            finish: required(places.at(-1), "a stage's last segment")(finish),
            scene,
            name,
        });
    }
    stage.solids.push(...stage.banks.map(bank => ({ ...bank, kind: paved.has(bank) ? "cobble" as const : "bank" as const })));
    for (const [kind, pieces] of [
        ["deck", stage.decks],
        ["landing", stage.landings],
        ["landing", stage.towers],
        ["log", stage.logs],
        ["stone", stage.stones],
        ["stump", stage.stumps],
        ["deck", stage.ropeBridges],
        ["ice", stage.floes],
        ["landing", stage.crags],
        ["landing", stage.huts],
        ["roof", stage.houses],
        ["landing", stage.bellTowers],
    ] as const)
    {
        stage.solids.push(...pieces.map(p => ({ ...p, kind })));
    }
    return stage;
}

// Quiet stretches sit between the demanding ones, and no checkpoint is more than a screen behind a
// place where a miss can fall.
const crossing: StagePlan = {
    name: "The Long Crossing",
    scene: "forest",
    segments: [bridge, gap, sanctuary, glade, aqueduct, brook, overlook],
};
// The newer segments, with the glade as a rest between the ravine and the pond.
const grove: StagePlan = { name: "The Grove", scene: "forest", segments: [meadow, ravine, glade, pond, hollow, overlook] };
// Variants of the first two stages' crossings (a low ravine, a rising brook, the aqueduct with its
// waterfall), then pieces of its own: the deadfall and the ruined tower it finishes on.
const fallenWood: StagePlan = {
    name: "The Fallen Wood",
    scene: "deepForest",
    segments: [thicket, lowRavine, risingBrook, glen, aqueductFalls, deadfall, ruinedTower],
};
// The snowy mountains: a rope bridge, a frozen stream, a cliff climb and a hut by the pass, with
// rests between. It plays alone as ?stage=mountains until a chapter takes it up.
const highPass: StagePlan = {
    name: "The High Pass",
    scene: "mountains",
    segments: [trailhead, ropeBridge, frozenStream, pinewood, cliff, hutPass],
};
// The walled town: in through the city gate, over the rooftops and the canal, a rest in the market
// street, along the eaves and up the bell tower. It plays alone as ?stage=city until a chapter
// takes it up.
const walledTown: StagePlan = {
    name: "The Walled Town",
    scene: "city",
    segments: [townGate, rooftops, market, eaves, belfry],
};
/** The chapter's title, shown on its cards. */
export const chapterTitle = "Chapter I · Through the Forest";
// The chapter plays three different stages, joined by fades. ?stage=crossing, ?stage=grove and
// ?stage=fallen play one stage alone, ?stage=mountains the snowy mountains' stage and ?stage=city
// the walled town's. Test
// layouts: ?stage=double is one stage of two copies of the first, for joins, checkpoints and the
// demo; ?stage=long a chapter of six copies of it, for chunked drawing on a level about twice the
// chapter's width.
const layouts: Partial<Record<string, StagePlan[]>> = {
    double: [{ ...crossing, segments: [...crossing.segments, ...crossing.segments] }],
    long: Array.from({ length: 6 }, () => crossing),
    crossing: [crossing],
    grove: [grove],
    fallen: [fallenWood],
    mountains: [highPass],
    city: [walledTown],
};
const chosen = layouts[new URLSearchParams(location.search).get("stage") ?? ""] ?? [crossing, grove, fallenWood];
/** The chapter being played, chosen by ?stage= and three stages by default. */
export const level = assemble(chosen);
