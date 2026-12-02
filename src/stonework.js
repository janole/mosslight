"use strict";

function timberBridge(g, deck, random) {
    const { x, y, width, height } = deck;
    const bottom = y + height;
    g.fillStyle = "#49363b";
    g.fillRect(x, y, width, height);
    for (let post = x + 24; post < x + width; post += 65 + Math.floor(random() * 22)) {
        const end = level.river.y + 3;
        g.fillStyle = "#483a3a";
        g.fillRect(post, bottom, 5, end - bottom);
        g.fillStyle = "#7b6153";
        g.fillRect(post, bottom + 3, 1, end - bottom - 4);
        const brace = 7 + Math.floor(random() * 8);
        for (let n = 0; n < brace; n++) {
            g.fillStyle = "#584443";
            g.fillRect(post - n, bottom + brace - n, 3, 3);
            g.fillRect(post + 3 + n, bottom + brace - n, 2, 3);
        }
        g.fillStyle = "#91775c";
        g.fillRect(post - 1, bottom + 2, 7, 2);
    }
    for (let offset = 0; offset < width;) {
        const w = Math.min(width - offset, 9 + Math.floor(random() * 12));
        const front = 3 + Math.floor(random() * 3);
        g.fillStyle = random() < 0.5 ? "#88614d" : "#795642";
        g.fillRect(x + offset, y, w - 1, front);
        g.fillStyle = "#b28a62";
        g.fillRect(x + offset + 1, y, Math.max(0, w - 2), 1);
        g.fillStyle = "#5f443d";
        g.fillRect(x + offset, y + 2, Math.floor(w * random()), 1);
        offset += w;
    }
}

// Each column has a top and bottom, so the same chipped face can taper into a wedge.
function stone(g, x, width, bounds, random) {
    const face = ["#686c60", "#5c655c", "#747465", "#606763"][Math.floor(random() * 4)];
    const moss = Math.floor(random() * width);
    const patch = 2 + Math.floor(random() * 6);
    const chip = Math.floor(random() * width);
    for (let i = 0; i < width; i++) {
        const [top, base] = bounds(i);
        const y = top + Number(i === chip || i === width - 1);
        const h = base - y;
        if (h <= 0) continue;
        g.fillStyle = "#383e40";
        g.fillRect(x + i, y, 1, h);
        if (i === width - 1 || h < 3) continue;
        g.fillStyle = i === 0 ? "#828471" : face;
        g.fillRect(x + i, y, 1, h - 2);
        g.fillStyle = "#999882";
        g.fillRect(x + i, y, 1, 1);
        if (i >= moss && i < moss + patch) {
            g.fillStyle = "#515c46";
            g.fillRect(x + i, y, 1, Math.min(h, 2 + (i % 3)));
            g.fillStyle = i % 4 ? "#83905b" : "#a8a06a";
            g.fillRect(x + i, y, 1, 1);
        } else if (random() < 0.13) {
            g.fillStyle = "#525950";
            g.fillRect(x + i, y + Math.floor(h / 2), 1, 1);
        }
    }
}

function crossing(g) {
    const random = seededRandom(32814);
    timberBridge(g, level.solids.find(s => s.kind === "deck"), random);
    const landing = level.solids.find(s => s.kind === "landing");
    function wall(x, top, width, height, course) {
        for (let y = top, row = 0; y < top + height; y += course, row++) {
            for (let i = 0; i < width;) {
                const w = Math.min(width - i, (row % 2 && !i ? 7 : 12) + Math.floor(random() * 6));
                stone(g, x + i, w, () => [y, Math.min(top + height, y + course)], random);
                i += w;
            }
        }
    }
    wall(landing.x, landing.y, landing.width, landing.height, 8);
    for (const zone of level.climbZones) {
        for (let y = landing.y + 2; y < zone.y + zone.height; y += 8) {
            const reach = 4 + Math.floor(random() * 4);
            stone(g, zone.x + zone.width - reach, reach + 4, () => [y, y + 4], random);
        }
    }
    const a = level.arch;
    const radius = a.width / 2;
    const rise = Math.round(a.height * 0.70);
    const spring = a.y + rise;
    const pier = 15;
    for (const x of [a.x, a.x + a.width - pier]) {
        wall(x, spring, pier, landing.y - spring, 7);
    }
    // Rasterize the ring between concentric half ellipses, one voussoir at a time.
    for (let k = 0; k < 17; k++) {
        const start = k * Math.PI / 17;
        const end = (k + 1) * Math.PI / 17;
        const point = (angle, inset) => [
            radius + Math.cos(angle) * (radius - inset),
            spring - Math.sin(angle) * (rise - inset)
        ];
        const corners = [point(start, 0), point(end, 0), point(end, pier), point(start, pier)];
        const left = Math.floor(Math.min(...corners.map(p => p[0])));
        const right = Math.ceil(Math.max(...corners.map(p => p[0])));
        stone(g, a.x + left, right - left, i => {
            const col = left + i + 0.5;
            const hits = [];
            for (let j = 0; j < 4; j++) {
                const [x, y] = corners[j];
                const [xx, yy] = corners[(j + 1) % 4];
                if (col >= Math.min(x, xx) && col < Math.max(x, xx)) {
                    hits.push(y + (yy - y) * (col - x) / (xx - x));
                }
            }
            return hits.length ? [Math.round(Math.min(...hits)), Math.round(Math.max(...hits))] : [0, 0];
        }, random);
    }
    for (const angle of [0.35, 0.53, 2.26, 2.38, 2.87]) {
        let x = Math.round(a.x + radius + Math.cos(angle) * radius);
        const y = Math.round(spring - Math.sin(angle) * rise);
        const length = 6 + Math.floor(random() * 11);
        for (let n = 0; n < length; n++) {
            if (random() < 0.24) x += random() < 0.5 ? -1 : 1;
            g.fillStyle = "#505c46";
            g.fillRect(x, y + n, 1, 2);
            if (n % 3 === 0) {
                g.fillStyle = random() < 0.6 ? "#849064" : "#677a55";
                g.fillRect(x - n % 2, y + n, 3, 1);
            }
        }
    }
}

const structures = scenery(1, crossing);
