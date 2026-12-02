"use strict";

const cloth = {
    h: "#ffa273", r: "#c7583b", m: "#9b4036", s: "#75363a", d: "#43303b",
    k: "#302c33", f: "#f6c18a", b: "#a16d50", t: "#d09261"
};

// Coordinates are relative to the soles. Each contour gives the upper corner,
// outer tip and lower corner of the cape, from the shoulder down to the hem.
function pose(headY, legs, contour, reaching = false) {
    const image = document.createElement("canvas");
    image.width = 28;
    image.height = -headY + Number(reaching);
    const origin = 23;
    const brush = image.getContext("2d");
    brush.translate(origin, image.height);
    function rows(x, y, pattern) {
        pattern.forEach((row, i) => Array.from(row).forEach((pixel, j) => {
            if (pixel === ".") return;
            brush.fillStyle = cloth[pixel];
            brush.fillRect(x + j, y + i, 1, 1);
        }));
    }
    function wedge(a, b, c, color) {
        brush.fillStyle = cloth[color];
        const edges = [[a, b], [b, c], [c, a]];
        for (let y = Math.min(a[1], b[1], c[1]); y < Math.max(a[1], b[1], c[1]); y++) {
            const cuts = [];
            for (const [p, q] of edges) {
                if (y < Math.min(p[1], q[1]) || y >= Math.max(p[1], q[1])) continue;
                cuts.push(p[0] + (q[0] - p[0]) * (y + 0.5 - p[1]) / (q[1] - p[1]));
            }
            const left = Math.round(Math.min(...cuts));
            brush.fillRect(left, y, Math.round(Math.max(...cuts)) - left, 1);
        }
    }

    rows(-7, -legs.length, legs);
    const neck = [0, headY + 8];
    const chest = [3, Math.max(headY + 17, -legs.length + 1)];
    const [upper, tip, lower] = contour;
    wedge(neck, upper, tip, "r");
    wedge(neck, tip, lower, "m");
    wedge(neck, lower, chest, "s");
    wedge(neck, [lower[0] + 2, lower[1] - 1], [1, chest[1]], "m");
    wedge(neck, chest, [3, headY + 10], "r");
    rows(-5, headY, ["...hhh", "..hrrrh", ".hrrrrrh", ".rrrmddd", "srrmdkff",
        "ssrmdkbf", ".ssmdkft", "..srrmdd", ".rhhrms", "..msssd"]);
    if (reaching) {
        rows(1, headY - 1, ["..ff", "..fb", "..dk", ".sk", ".sk", "ss"]);
    } else {
        rows(0, headY + 12, [".ms", ".sd", "..tf", "..bb"]);
    }
    return { image, origin };
}

const planted = ["....dddbbb", "....kb..tb", "....kb..bb", "....bb..bd", "....dk..dk", "...bkk..bkk", "...kkk..kkk"];
const extended = ["....dddbbb", "...dd...tb", "..bb....bb", ".bd......b", "dk.......d", "kk.......bkk", ".........kkk"];
const gathered = [".....ddbb", "......dbb", ".....kbd", ".....kkb", ".......b", ".......dk", ".......kkk"];
const tucked = ["...dddbbbb", "...dbb..tb", "..dk...bb", ".kk...bd", "......kkk"];
const idlePoses = [
    pose(-25, planted, [[-7, -14], [-10, -6], [-5, -5]]),
    pose(-25, planted, [[-8, -14], [-11, -7], [-5, -5]])
];
const runPoses = [
    pose(-23, extended, [[-11, -13], [-17, -14], [-9, -7]]),
    pose(-24, gathered, [[-10, -12], [-16, -10], [-7, -6]]),
    pose(-23, [".....ddbbb", ".....db..b", "....tb..bd", "...bb...kk", "..bd", "..dk", ".kkk"], [[-11, -14], [-17, -15], [-8, -8]]),
    pose(-24, gathered, [[-11, -12], [-15, -9], [-7, -6]])
];
const pushOff = pose(-24, extended, [[-8, -13], [-12, -4], [-5, -3]]);
const apex = pose(-21, tucked, [[-12, -12], [-17, -13], [-9, -6]]);
const falling = pose(-23, planted, [[-10, -19], [-15, -22], [-8, -10]]);
const landing = pose(-21, planted, [[-9, -14], [-14, -18], [-10, -7]]);
const dashPose = pose(-19, extended, [[-14, -12], [-23, -14], [-15, -7]]);
const climbPoses = [
    pose(-23, tucked, [[-6, -12], [-7, -4], [-3, -5]], true),
    pose(-24, gathered, [[-7, -13], [-8, -6], [-3, -5]], true)
];

function travelerPose(t) {
    if (t.climbing) return climbPoses[Math.floor(t.y / 5) % 2];
    if (t.dashTime > 0) return dashPose;
    if (!t.grounded) {
        if (t.vy < -55) return pushOff;
        if (t.vy > 55) return falling;
        return apex;
    }
    if (t.landingTime > 0) return landing;
    if (t.walking) return runPoses[Math.floor(t.stride / 7) % runPoses.length];
    return idlePoses[Math.floor(t.idleTime * 2) % 2];
}
