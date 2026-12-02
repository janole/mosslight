"use strict";

const airRandom = seededRandom(7632);
const motes = Array.from({ length: 42 }, (_, i) => ({
    x: airRandom() * level.width,
    y: 112 + airRandom() * 105,
    phase: airRandom() * Math.PI * 2,
    near: i % 3 === 0
}));

function drawMotes(near) {
    for (const mote of motes) {
        if (mote.near !== near) continue;
        const phase = mote.phase + atmosphereTime * (near ? 0.6 : 0.35);
        const x = mote.x - camera.x * (near ? 0.94 : 0.57) + Math.sin(phase) * 7;
        const y = mote.y + Math.cos(phase * 0.8) * 4;
        ctx.fillStyle = near ? "#efd59a" : "#b5b69d";
        ctx.fillRect(Math.round(x), Math.round(y), near && Math.sin(phase) > 0.8 ? 2 : 1, 1);
    }
}

const waterRandom = seededRandom(842);
const ripples = Array.from({ length: 85 }, () => ({
    x: waterRandom() * level.river.width,
    y: Math.floor(waterRandom() * level.river.height),
    length: 2 + waterRandom() * 15,
    phase: waterRandom() * Math.PI * 2
}));

const riverMirror = document.createElement("canvas");
riverMirror.width = canvas.width;
riverMirror.height = level.river.height;
const mirrorContext = riverMirror.getContext("2d");
mirrorContext.imageSmoothingEnabled = false;

function drawRiver() {
    const water = level.river;
    const left = water.x - Math.round(camera.x);
    if (left + water.width <= 0 || left >= canvas.width) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, water.y, water.width, water.height);
    ctx.clip();
    ctx.fillStyle = "#486768";
    ctx.fillRect(left, water.y, water.width, water.height);
    // Compress the skyline once, then displace pairs of reflected scanlines.
    mirrorContext.drawImage(canvas, 0, water.y - 25 - 2 * water.height,
        canvas.width, 2 * water.height, 0, 0, canvas.width, water.height);
    ctx.globalAlpha = 0.27;
    for (let row = 0; row < water.height; row += 2) {
        const shift = Math.round(Math.sin(row * 1.7 + atmosphereTime) * 2);
        ctx.drawImage(riverMirror, 0, Math.max(0, water.height - row - 2), canvas.width, 2,
            shift, water.y + row, canvas.width, 2);
    }
    ctx.globalAlpha = 1;
    const sunX = 280 - Math.round(camera.x * backdrop[0].rate);
    for (const ripple of ripples) {
        const phase = ripple.phase + atmosphereTime * 0.8;
        const x = left + ripple.x + Math.sin(phase) * 3;
        const lit = Math.abs(x - sunX) < 14 + ripple.y * 0.8;
        ctx.fillStyle = lit ? "#c4ae8f" : "#799596";
        ctx.fillRect(Math.round(x), water.y + ripple.y,
            Math.round((lit ? 1.65 : 1) * ripple.length * (0.65 + 0.35 * Math.cos(phase))), 1);
    }
    ctx.restore();
}
