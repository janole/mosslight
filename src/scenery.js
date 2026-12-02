"use strict";

function scenery(rate, paint) {
    const image = document.createElement("canvas");
    image.width = canvas.width + Math.ceil((level.width - canvas.width) * rate);
    image.height = canvas.height;
    paint(image.getContext("2d"), image.width);
    return { image, rate };
}

function sunset(g, width) {
    const random = seededRandom(782);
    const gradient = g.createLinearGradient(0, 0, 0, 160);
    gradient.addColorStop(0, "#978899");
    gradient.addColorStop(0.35, "#c29da0");
    gradient.addColorStop(0.7, "#ecb48f");
    gradient.addColorStop(1, "#f5d399");
    g.fillStyle = gradient;
    g.fillRect(0, 0, width, canvas.height);
    const glow = g.createRadialGradient(280, 55, 14, 280, 55, 40);
    glow.addColorStop(0, "rgba(255,230,169,0.52)");
    glow.addColorStop(1, "rgba(255,230,169,0)");
    g.fillStyle = glow;
    g.fillRect(240, 15, 80, 80);
    for (let y = 16; y >= -16; y--) {
        const span = Math.floor(Math.sqrt(256 - y * y));
        g.fillStyle = "#fff0b7";
        g.fillRect(280 - span, 55 + y, span * 2 + 1, 1);
    }
    for (let i = 0; i < 80; i++) {
        const x = Math.floor(random() * width);
        const y = Math.floor(random() * 109);
        const span = 5 + Math.floor(random() * 44);
        g.fillStyle = y < 59 ? "#ab909e" : "#dfaaa0";
        g.fillRect(x, y, span, 2);
        g.fillRect(x + 5, y - 2, Math.floor(span * 0.6), 2);
        g.fillStyle = y < 59 ? "#c8a4a4" : "#f1c19d";
        g.fillRect(x - 3, y + 2, Math.ceil(span * 0.7), 1);
    }
}

// Each summit has a descending spur separating its two faces.
function ridge(g, valleys, peaks, colors) {
    for (let i = 0; i < peaks.length; i++) {
        const [left, floor] = valleys[i];
        const [right, nextFloor] = valleys[i + 1];
        const [peak, top, spur] = peaks[i];
        for (let x = left; x < right; x++) {
            const west = x < peak;
            const t = west ? (peak - x) / (peak - left) : (x - peak) / (right - peak);
            const relief = Math.sin(t * Math.PI) * (2 * Math.sin(x / 8) + Math.cos(x / 3));
            const crest = Math.round(top + t * ((west ? floor : nextFloor) - top) + relief);
            g.fillStyle = colors[0];
            g.fillRect(x, crest, 1, canvas.height - crest);
            if (!west) {
                const fold = x < spur
                    ? top + (x - peak) / (spur - peak) * (151 - top)
                    : nextFloor + (151 - nextFloor) * (right - x) / (right - spur);
                g.fillStyle = colors[1];
                g.fillRect(x, crest, 1, Math.max(0, Math.round(fold + relief) - crest));
            }
        }
    }
}

function aqueduct(g, width) {
    const random = seededRandom(1349);
    ridge(g, [[0,124],[85,133],[177,128],[257,140],[332,123],[450,130],[width,120]],
        [[39,96,60],[139,106,152],[205,118,229],[313,99,322],[399,78,425],[493,101,520]],
        ["#d9b39d", "#c7a69b"]);
    ridge(g, [[0,143],[62,131],[152,147],[249,138],[353,133],[432,142],[width,140]],
        [[28,117,43],[96,110,112],[205,126,217],[311,112,337],[394,97,414],[491,119,508]],
        ["#c2a295", "#af9591"]);
    const face = "#ac9291";
    g.fillStyle = face;
    for (let x = 98; x < width - 18; x += 23) {
        if (x > 278 && x < 355) continue;
        // The underside steps up over each opening, down to the shared pier.
        for (let u = 0; u < 23; u++) {
            const d = Math.abs(u - 11);
            const depth = d >= 9 ? 51 : 16 - Math.floor(Math.sqrt(81 - d * d));
            g.fillRect(x + u, 115, 1, depth);
        }
        g.fillStyle = "#c5a79a";
        g.fillRect(x, 114, 22, 1);
        g.fillRect(x + 20, 130, 1, 25);
        if (random() < 0.5) g.fillRect(x + 2, 112, 3 + Math.floor(random() * 6), 2);
        g.fillStyle = face;
    }
    for (const [x, top, w] of [[144,95,5], [162,84,8], [174,91,16], [194,65,9],
        [239,102,5], [391,89,6], [442,96,12], [486,77,8]]) {
        g.fillStyle = face;
        g.fillRect(x, top, w, 115 - top);
        g.fillRect(x - 1, top + 5, w + 2, 2);
        for (let u = 0; u < w; u++) {
            const h = Math.floor((1 - Math.abs(2 * u / w - 1)) * w * 0.85);
            g.fillRect(x + u, top - h, 1, h);
        }
        g.fillStyle = "#c4a398";
        g.fillRect(x + 1, top + 8, 1, 113 - top);
        for (let u = 3; u < w - 1; u += 4) {
            g.fillStyle = "#927f82";
            g.fillRect(x + u, top + 4, 2, Math.floor(w / 2));
            g.fillStyle = "#bfa196";
            g.fillRect(x + u, top + 16, 2, 3);
        }
    }
    // A foothill partly buries the piers, leaving openings of uneven heights.
    for (let x = 0; x < width; x++) {
        const y = Math.round(139 + 5 * Math.sin(x / 39) + 4 * Math.cos(x / 19));
        g.fillStyle = "#ab9893";
        g.fillRect(x, y, 1, canvas.height - y);
    }
    for (let i = 0; i < 90; i++) {
        const x = 102 + Math.floor(random() * (width - 125));
        if (x >= 282 && x < 374) continue;
        g.fillStyle = "#b99b94";
        g.fillRect(x, 116 + Math.floor(random() * 4), 2, 1);
    }
}

function woods(g, width, near) {
    const random = seededRandom(near ? 434 : 289);
    const shade = near ? "#52686a" : "#808a83";
    const light = near ? "#667977" : "#989b8d";
    const ground = x => Math.round((near ? 182 : 159) + 6 * Math.sin(x / 49) + 6 * Math.cos(x / 33));
    g.fillStyle = shade;
    for (let x = 0; x < width; x++) {
        const y = ground(x);
        g.fillRect(x, y, 1, canvas.height - y);
    }
    for (let start = -24; start < width;) {
        const spread = 12 + random() * 43;
        const height = (near ? 17 : 10) + random() * 17;
        for (let x = start; x < start + spread; x += 2 + Math.floor(random() * 5)) {
            const mass = Math.sin(Math.PI * (x - start) / spread);
            const h = Math.round(4 + height * (0.25 + 0.75 * mass) * (0.4 + random() * 0.65));
            const base = ground(x) + 2;
            const radius = h * (0.16 + random() * 0.12);
            const tiers = 3 + Math.floor(random() * 3);
            for (let row = 0; row < h; row++) {
                const t = row / h;
                const r = Math.floor(radius * t * (0.52 + 0.48 * ((t * tiers) % 1)));
                g.fillStyle = shade;
                g.fillRect(x - r, base - h + row, 2 * r + 1, 1);
                if (r > 1 && (row + 1) % 3) {
                    g.fillStyle = light;
                    g.fillRect(x + r, base - h + row, 1, 1);
                }
            }
        }
        start += spread + 3 + Math.floor(random() * 15);
    }
}

// Knots give the trunk and each fork its own changing width in world pixels.
function growTree(g, baseX, baseY, scale, facing, seed) {
    const random = seededRandom(seed);
    const px = x => Math.round(baseX + x * scale * facing);
    const py = y => Math.round(baseY + y * scale);
    function span(x, y, w, color) {
        const a = px(x), b = px(x + w);
        g.fillStyle = color;
        g.fillRect(Math.min(a, b), py(y), Math.max(1, Math.abs(b - a)),
            Math.max(1, py(y + 1) - py(y)));
    }
    function limb(knots) {
        for (let i = 1; i < knots.length; i++) {
            const [x, y, w] = knots[i - 1];
            const [endX, endY, endW] = knots[i];
            for (let row = y; row > endY; row--) {
                const t = (row - y) / (endY - y);
                const width = w + (endW - w) * t;
                const left = x + (endX - x) * t - width / 2;
                span(left, row, width, "#382e35");
                if (width > 3) span(left + width * 0.13, row, width * 0.34, "#614746");
                if (width > 7 && Math.sin(row / 6 + i) > -0.5)
                    span(left + width * 0.22, row, width * 0.11, "#8c6754");
            }
        }
    }
    limb([[0,1,29],[-4,-13,17],[-2,-60,14],[-9,-112,11],[1,-154,9],[-6,-197,5]]);
    const crowns = [[-6,-194,45], [-33,-161,46], [14,-146,37]];
    for (const [side, anchor, reach] of [[-1,-40,77],[1,-57,46],[-1,-94,106],
        [1,-106,66],[-1,-133,75],[1,-149,49]]) {
        const joint = anchor + Math.floor(random() * 17) - 8;
        const tip = side * reach * (0.78 + random() * 0.41);
        const top = joint - 38 - Math.floor(random() * 18);
        const elbow = tip * (0.32 + random() * 0.23);
        const middle = Math.floor(joint + (top - joint) * (0.27 + random() * 0.4));
        limb([[-5,joint,9],[elbow,middle,5],[tip,top,2]]);
        limb([[elbow,middle,4],[tip * 0.64,top - 12,1]]);
        crowns.push([tip,top - 2,28 + random() * 11], [tip * 0.64,top - 14,18]);
    }
    function leaves(cx, cy, radius) {
        // Lobes share an underside, with smaller sprays catching light on top.
        const count = 4 + Math.floor(random() * 4);
        for (let i = 0; i < count; i++) {
            const t = i / (count - 1);
            const x = cx + (2 * t - 1) * radius * 0.76;
            const y = cy - 5 * Math.sin(t * Math.PI) + random() * 6;
            const w = radius * (0.22 + random() * 0.21);
            const h = 4 + w * (0.22 + random() * 0.28);
            for (let row = -Math.floor(h); row <= h; row++) {
                const half = w * Math.sqrt(1 - (row / h) ** 2);
                const left = x - half + Math.floor(random() * 2);
                const tone = row > h * 0.32 ? "#283638" : row > -h * 0.35 ? "#394940" : "#4d5c46";
                span(left, y + row, half * 2 + 1, tone);
            }
            for (let j = 0; j < w; j++) {
                const dx = (random() * 2 - 1) * w * 0.85;
                const rim = y - h * Math.sqrt(1 - (dx / w) ** 2);
                const dy = Math.floor(random() * 5) - 1;
                span(x + dx, rim + dy, 2 + random() * 4,
                    dy < 1 && random() < 0.3 ? "#9b9567" : "#637050");
            }
        }
    }
    for (const crown of crowns) leaves(...crown);
}

function bankside(g) {
    const random = seededRandom(6724);
    for (const bank of level.solids.filter(s => s.kind === "bank")) {
        g.save();
        g.translate(bank.x, bank.y);
        g.beginPath();
        g.rect(0, -12, bank.width, bank.height + 12);
        g.clip();
        g.fillStyle = "#342c34";
        g.fillRect(0, 0, bank.width, bank.height);

        // Overlapping pockets thin out into cool shadow below the root zone.
        for (let i = 0; i < bank.width * 0.6; i++) {
            const x = Math.floor(random() * bank.width);
            const y = Math.floor(random() ** 1.5 * bank.height);
            const w = 3 + random() * 18;
            const h = 2 + Math.floor(random() * 5);
            g.fillStyle = y < 30 ? (random() < 0.6 ? "#504042" : "#45373c") :
                (random() < 0.5 ? "#302e35" : "#3e333a");
            for (let row = -h; row <= h; row++) {
                const span = Math.ceil(w * (1 - (row / (h + 1)) ** 2));
                g.fillRect(x - span + row, y + row, 2 * span, 1);
            }
        }
        for (let i = 0; i < bank.width / 5; i++) {
            const x = Math.floor(random() * bank.width);
            const y = 8 + Math.floor(random() ** 1.4 * bank.height);
            const w = 3 + Math.floor(random() * 9);
            const h = Math.ceil(w * (0.25 + random() * 0.35));
            for (let row = 0; row < h; row++) {
                const inset = Math.abs(row - Math.floor(h / 2));
                g.fillStyle = row < h / 2 ? "#675454" : "#51454a";
                g.fillRect(x + inset, y + row, w - inset, 1);
            }
            g.fillStyle = y < 36 ? "#98806a" : "#746260";
            g.fillRect(x + Math.floor(h / 2), y, Math.ceil(w * 0.5), 1);
        }

        for (let x = 0; x < bank.width; x++) {
            const depth = Math.round(5 + 2 * Math.sin(x / 8) + Math.cos(x / 3));
            g.fillStyle = "#50513d";
            g.fillRect(x, 0, 1, depth);
            g.fillStyle = "#777b50";
            g.fillRect(x, 0, 1, 2);
            if (Math.sin(x / 11) + random() > 0.2 || x < 5 || x >= bank.width - 5) {
                g.fillStyle = "#b3a367";
                g.fillRect(x, 0, 1, 1);
            }
        }

        for (let x = 5; x < bank.width - 6; x += 2 + Math.floor(random() * 5)) {
            const rise = 1 + Math.round(1.5 + 1.5 * Math.sin(x / 8));
            const width = 2 + Math.floor(random() * 4);
            g.fillStyle = "#68744e";
            g.fillRect(x, -rise + 1, width, rise + 1);
            g.fillStyle = "#929663";
            g.fillRect(x + 1, -rise, width - 1, 1);
        }

        for (let base = 9; base < bank.width - 7; base += 14 + Math.floor(random() * 29)) {
            const vine = random() < 0.36;
            const length = 11 + Math.floor(random() * 22);
            const bend = random() * 1.4 - 0.7;
            for (let row = 2; row < length; row++) {
                const x = base + Math.round(bend * row + Math.sin(row / 4) * 2);
                g.fillStyle = vine ? "#586045" : "#715849";
                g.fillRect(x, row, row < 8 ? 2 : 1, 1);
                const side = row % 8 < 4 ? -1 : 1;
                if (vine && row % 4 === 0) {
                    g.fillStyle = side < 0 ? "#88905c" : "#657650";
                    g.fillRect(x + side * 2 - 1, row - 1, 3, 2);
                    g.fillRect(x + side, row + 1, 1, 1);
                } else if (!vine && row % 9 === 0) {
                    for (let n = 0; n < 5; n++) g.fillRect(x + side * n, row + n, 1, 1);
                }
            }
        }

        for (let base = 15; base < bank.width - 12; base += 21 + Math.floor(random() * 24)) {
            const fern = random() < 0.55;
            for (let stem = 0; stem < 7; stem++) {
                const lean = (stem - 3) * (1 + random() * 2);
                const h = 4 + Math.floor(random() * 7);
                g.fillStyle = ["#535f47", "#788559", "#99a168"][stem % 3];
                for (let n = 0; n <= h; n++) {
                    const x = base + Math.round(lean * (n / h) ** 1.5);
                    g.fillRect(x, -n, 1, 1);
                    if (fern && n > 1 && n < h && n % 2 === 0) {
                        const leaf = Math.ceil(3 * (1 - n / h));
                        g.fillRect(x - leaf, -n - 1, leaf * 2 + 1, 1);
                    }
                }
            }
        }
        g.restore();
    }
}

const backdrop = [
    scenery(0.04, sunset),
    scenery(0.16, aqueduct),
    scenery(0.29, (g, w) => woods(g, w, false)),
    scenery(0.48, (g, w) => woods(g, w, true)),
    scenery(1, g => {
        growTree(g, -16, 180, 0.80, -1, 438);
        growTree(g, 451, 180, 1.05, 1, 811);
        growTree(g, 734, 170, 0.76, -1, 362);
        growTree(g, 1031, 170, 0.96, 1, 995);
    })
];

const forestFloor = scenery(1, bankside);

function foregroundPlants(g, width) {
    const random = seededRandom(3107);
    const rootY = canvas.height + 2;
    for (let center = -8; center < width + 35;) {
        const spread = 14 + random() * 25;
        const height = 13 + random() * 35;
        for (let i = 0; i < spread; i++) {
            const offset = (random() * 2 - 1) * spread;
            const rootX = center + offset;
            const h = Math.ceil(5 + height * (1 - Math.abs(offset) / spread) * random());
            const bend = offset * 0.4 + (random() - 0.5) * 19;
            const leafy = random() < 0.36;
            const shade = random() < 0.7 ? "#19292b" : "#30413b";
            let nextLeaf = 5;
            let side = random() < 0.5 ? -1 : 1;
            for (let row = 0; row < h; row++) {
                const t = row / h;
                const x = Math.round(rootX + bend * t * t);
                const y = rootY - row;
                g.fillStyle = shade;
                g.fillRect(x, y, t < 0.55 ? 2 : 1, 1);
                if (leafy && row === nextLeaf) {
                    const length = Math.ceil((6 + random() * 6) * (1 - 0.55 * t));
                    for (let n = 0; n < length; n++) {
                        const thickness = 1 + Math.round(3 * Math.sin(Math.PI * n / length));
                        g.fillRect(x + side * n, y - Math.floor(n * 0.6), 1, thickness);
                    }
                    side = -side;
                    nextLeaf += 4 + Math.floor(random() * 3);
                }
            }
        }
        center += spread * 2 + 11 + random() * 50;
    }
}

const foreground = scenery(1.4, foregroundPlants);
