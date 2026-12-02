"use strict";

function draw() {
    ctx.drawImage(sky.image, -Math.round(camera.x * sky.rate), 0);
    drawClouds();
    drawSkyVeil();
    for (const { image, rate } of backdrop) {
        ctx.drawImage(image, -Math.round(camera.x * rate), 0);
    }
    drawRain(0);
    ctx.drawImage(ruinLayer.image, -Math.round(camera.x), 0);
    ctx.drawImage(bigTrees.image, -Math.round(camera.x), 0);

    drawRiver();
    drawMotes(false);

    for (const bank of level.solids.filter(s => s.kind === "bank")) {
        fillWorldRect(bank.x, bank.y, bank.width, bank.height, "#54444b");
    }
    ctx.drawImage(structures.image, -Math.round(camera.x), 0);
    ctx.drawImage(forestFloor.image, -Math.round(camera.x), 0);
    drawWetScene();
    drawSplashes();
    drawRain(1);

    drawMotes(true);
    fillWorldRect(level.finish.x - 3, level.finish.y - 2, 6, 2, "#efc994");
    const { image, origin } = travelerPose(traveler);
    ctx.save();
    ctx.translate(Math.round(traveler.x - camera.x), Math.round(traveler.y));
    ctx.scale(traveler.facing, 1);
    ctx.drawImage(image, -origin, -image.height);
    ctx.restore();
    drawRain(2);
    ctx.drawImage(foreground.image, -Math.round(camera.x * foreground.rate), 0);
}

const step = 1 / 60;
let previous = null;
let accumulator = 0;
let frameId;

function frame(now) {
    if (previous !== null) {
        accumulator += Math.min((now - previous) / 1000, 0.1);
    }
    previous = now;
    while (accumulator >= step) {
        update(step);
        accumulator -= step;
    }
    draw();
    frameId = requestAnimationFrame(frame);
}

function syncLoop() {
    clearInput();
    cancelAnimationFrame(frameId);
    previous = null;
    accumulator = 0;
    if (!document.hidden) frameId = requestAnimationFrame(frame);
}

resize();
draw();
syncLoop();
window.addEventListener("resize", resize);
document.addEventListener("visibilitychange", syncLoop);
