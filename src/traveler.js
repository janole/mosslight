"use strict";

const cloth = {
    r: "#b44935", h: "#ee8860", s: "#80383b", d: "#422f39",
    k: "#302b32", f: "#f1bc86", b: "#9b684b"
};
// Rows run from crown to sole. Origin is the column over the foot anchor.
function pose(origin, rows) {
    const image = document.createElement("canvas");
    image.width = Math.max(...rows.map(row => row.length));
    image.height = rows.length;
    const brush = image.getContext("2d");
    rows.forEach((row, y) => Array.from(row).forEach((pixel, x) => {
        if (pixel === ".") return;
        brush.fillStyle = cloth[pixel];
        brush.fillRect(x, y, 1, 1);
    }));
    return { image, origin };
}

const hood = ["....hhh", "...hrrrh", "..srrrdd", "..srrdkf", "...ssdkf", "...drrd"];
const idleLegs = ["..ssdbb", "...d.dk", "...b..b", "..kk..kk"];
const idlePoses = [
    pose(5, [...hood, "..srhrr", "..srrsr", ".srrrsdf", ".srrssd", ...idleLegs]),
    pose(5, [...hood, "..srhrr", "..srrsr", ".rrrssdf", "srrrssd", ...idleLegs])
];
const runCloak = [".........hhh", "........hrrrh", ".......srrrdd", ".......srrdkf", "........ssdkf",
    "......rrhrsd", "hrrhhrrrssrr", ".ssssrssrrsdf", ".....rrrssdb"];
const runPoses = [
    pose(9, [...runCloak, "....sssd.bbb", "......db..db", ".....bk....b", "....kk.....kk"]),
    pose(9, [...runCloak, "......sdbbb", ".......kbd", "........bb", "........kk"]),
    pose(9, [...runCloak, ".......bbbdb", ".......b..dk", "......bk..k", ".....kk"]),
    pose(9, [...runCloak, "......sbdbb", ".......db.bk", ".........b", ".........kk"])
];
const jumpPose = pose(5, [...hood, ".rrhrrsf", "hrrrssd", ".rssrdbb", "ss.dbb.k", "...bd", "..kk"]);
const climbPoses = [
    pose(5, [...hood, "...rhrr.f", "..srrrdb", "..srrsk", ".srrsdbb", ".ssd.b.k", "...d.b", "...bk", "...kk"]),
    pose(5, [".......f", "....hhhb", "...hrrrk", "..srrrdd", "..srrdkf", "...ssdkf",
        "...rhrr", "..srrrd", ".srrrsdf", ".ssdbbb", "...bk.b", "...k..d", "......kk"])
];
const dashPose = pose(10, ["..........hhh", ".........hrrrh", "........srrrdd",
    "hrrr...srrrdkf", "..ssrrhrrrsdkf", "....ssrrrrsrd", "..hrrrrsssrddf",
    "rrrssssdbbbb", "...dddbb...b", "..kk.......kk"]);

function travelerPose(t) {
    if (t.climbing) return climbPoses[Math.floor(t.y / 5) % 2];
    if (t.dashTime > 0) return dashPose;
    if (!t.grounded) return jumpPose;
    if (t.walking) return runPoses[Math.floor(t.stride / 7) % runPoses.length];
    return idlePoses[Math.floor(t.idleTime * 2) % 2];
}
