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

// Trace a skyline through shelves, saddles and the occasional steep bluff.
function ridge(g, knots, shade, light, seed) {
    const random = seededRandom(seed);
    let scree = 0;
    for (let i = 1; i < knots.length; i++) {
        const [left, y0] = knots[i - 1];
        const [right, y1] = knots[i];
        for (let x = left; x < right; x++) {
            const t = (x - left) / (right - left);
            const slope = t * t * (3 - 2 * t);
            scree = scree * 0.81 + (random() - 0.5) * 1.8;
            const y = Math.round(y0 + (y1 - y0) * slope + scree);
            g.fillStyle = shade;
            g.fillRect(x, y, 1, canvas.height - y);
            // Narrow ribs emerge from the shoulder and peter out down the face.
            const exposure = Math.sin(x / 14) + 0.7 * Math.cos(x / 6) + (y1 - y0) / (right - left);
            const depth = Math.round(3 + 5 * exposure + scree);
            g.fillStyle = light;
            if (depth > 0) g.fillRect(x, y, 1, depth);
        }
    }
}

function aqueduct(g, width) {
    const random = seededRandom(1349);
    ridge(g, [[0,96],[19,98],[28,104],[58,107],[85,122],[117,125],[137,119],
        [156,117],[184,127],[232,133],[267,123],[289,122],[306,113],[314,114],
        [339,102],[356,99],[366,89],[388,86],[404,89],[419,84],[437,88],
        [454,102],[478,106],[496,118],[536,121],[width,116]], "#cba89b", "#d4af9d", 151);
    ridge(g, [[0,128],[28,122],[48,124],[70,118],[77,112],[101,108],[109,111],
        [129,112],[147,123],[160,125],[169,130],[201,132],[236,139],[266,136],
        [282,128],[302,127],[329,116],[349,117],[365,109],[390,106],[402,100],
        [423,101],[440,114],[451,115],[477,126],[506,124],[529,128],[width,124]],
        "#b69e99", "#c5a698", 590);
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
        const broadleaf = random() < 0.27;
        const standTone = near ? "#5c706b" : "#89918a";
        for (let x = start; x < start + spread; x += 2 + Math.floor(random() * 5)) {
            const mass = Math.sin(Math.PI * (x - start) / spread);
            const h = Math.round(4 + height * (0.25 + 0.75 * mass) * (0.4 + random() * 0.65));
            const base = ground(x) + 2;
            const radius = h * (0.16 + random() * 0.12);
            const tiers = 3 + Math.floor(random() * 3);
            if (broadleaf) {
                const crown = Math.max(3, h * 0.38);
                g.fillStyle = shade;
                g.fillRect(x - 1, base - h + 2, 2, h);
                for (let row = 0; row < h; row++) {
                    const d = 2 * row / h - 1;
                    const r = Math.round(crown * Math.sqrt(1 - d * d));
                    g.fillStyle = row < h * 0.4 ? standTone : shade;
                    g.fillRect(x - r, base - h + row, 2 * r + 1, 1);
                }
                continue;
            }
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
function growTree(g, baseX, baseY, scale, facing, seed, trunk, branches) {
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
    limb(trunk);
    const [leaderX, leaderY] = trunk[trunk.length - 1];
    const crowns = [[leaderX, leaderY, 38]];
    for (const [joint, elbowX, elbowY, tipX, tipY, radius] of branches) {
        const [x, y, width] = trunk[joint];
        limb([[x,y,width * 0.7],[elbowX,elbowY,5],[tipX,tipY,2]]);
        const forkX = elbowX + (tipX - elbowX) * (random() - 0.3);
        const forkY = tipY - 5 - Math.floor(random() * 15);
        limb([[elbowX,elbowY,4],[forkX,forkY,1]]);
        crowns.push([tipX,tipY,radius], [forkX,forkY,radius * 0.6]);
    }
    function leaves(cx, cy, radius) {
        function cluster(x, y, w, h, color) {
            for (let row = -Math.floor(h); row <= h; row++) {
                const half = w * Math.sqrt(1 - (row / (h + 0.5)) ** 2);
                const inset = Math.floor(random() * 2);
                span(x - half + inset, y + row, Math.max(1, half * 2 - inset), color);
            }
        }
        const spread = radius * 0.84;
        const rise = radius * (0.25 + random() * 0.22);
        const tilt = (random() - 0.5) * rise;
        for (let i = 0; i < 15; i++) {
            const offset = random() * 2 - 1;
            const x = cx + offset * spread;
            const y = cy - (1 - offset * offset) * rise * random() + offset * tilt;
            const size = radius * (0.22 + random() * 0.25);
            cluster(x, y, size, size * 0.62, random() < 0.5 ? "#253538" : "#34453e");
            // Paint overlapping sprays into the face as well as along the rim.
            for (let j = 0; j < 5; j++) {
                const dx = (random() - 0.5) * size * 1.4;
                const dy = (random() - 0.65) * size * 0.85;
                const sunward = dx * facing < 0 && random() < 0.65;
                cluster(x + dx, y + dy, 2 + size * random() * 0.42, 1 + random() * 2.8,
                    sunward ? "#75805a" : random() < 0.5 ? "#53654a" : "#415343");
                if (sunward && random() < 0.45) span(x + dx, y + dy - 1, 2, "#a29c69");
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
        growTree(g, -16, 180, 0.80, -1, 438,
            [[0,1,25],[-7,-23,18],[-18,-57,13],[-12,-94,9],[-38,-162,4]],
            [[1,-49,-58,-77,-67,30],[2,-57,-84,-87,-129,37],[3,12,-131,28,-156,42]]);
        growTree(g, 451, 180, 1.05, 1, 811,
            [[0,1,30],[-5,-15,21],[-7,-56,16],[1,-116,13],[-7,-162,9],[4,-197,5]],
            [[2,-37,-80,-68,-108,38],[2,34,-68,60,-99,30],[3,-50,-131,-102,-138,39],
             [3,25,-142,43,-156,45],[4,-32,-177,-64,-193,43]]);
        growTree(g, 734, 170, 0.76, -1, 362,
            [[0,1,26],[4,-19,18],[19,-59,13],[25,-81,11],[4,-119,8],[13,-166,4]],
            [[2,54,-75,92,-86,32],[3,-8,-97,-38,-144,43],[3,52,-116,58,-153,28],
             [4,-18,-139,-26,-161,34]]);
        growTree(g, 1031, 170, 0.96, 1, 995,
            [[0,1,31],[-6,-27,20],[-4,-61,16],[-16,-119,12],[-10,-174,7],[-24,-201,4]],
            [[2,-42,-70,-105,-81,24],[3,-48,-143,-77,-153,40],[3,21,-137,52,-168,35],
             [4,-45,-183,-67,-196,38]]);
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
